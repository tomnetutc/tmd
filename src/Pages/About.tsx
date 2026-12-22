import { Content } from "../components/About/Content";
import "../App.css";
import { Container, Nav } from "react-bootstrap";
import { HomepageNavbar } from "../HomepageNavbar";
import { TravelDataProvider, useDocumentTitle } from "../utils/Helpers";
import { useEffect } from "react";
import { Sidebar } from "../components/About/Sidebar"
import Footer from "../components/Footer"



export function About(): JSX.Element {

    useDocumentTitle('About');

    useEffect(() => {
        // Warm only the person-level data used by the default Trip Purpose page; trip-level and
        // day-pattern data load when those views are opened (keeps phones and Safari responsive).
        TravelDataProvider.getInstance().loadData().catch(console.error);
    });

    return (
        <>
            <HomepageNavbar />
            <Container>
                <Sidebar />
                <Content />
            </Container>
            <Footer 
                
                footerBackgroundcolor="white" />
            
        </>
    );
}
